import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { VOICE } from './voice';
import {
  branchArt,
  claimArt,
  claimWords,
  coverArt,
  critterArt,
  meadowArt,
  pawArt,
  stampArt,
  windowArt,
} from './art';
import {
  CARDS,
  CLAIMS,
  STAMPS,
  markOfSide,
  pathMiss,
  WINDOWS,
  SafariRound,
  planRound,
  safariLayout,
  scopePositions,
  windowPositions,
  type Box,
  type ClaimId,
  type HintTarget,
  type Scope,
  type ScreenLayout,
  type Stamp,
  type WindowId,
} from './logic';

const PLACE: Record<WindowId, string> = { sun: 'sunny side', shade: 'shady side', path: 'middle path' };
const SCOPE_PLACE: Record<Scope, string> = { sun: 'sunny side', shade: 'shady side', meadow: 'meadow' };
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
const listOf = (xs: string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and the ${xs[xs.length - 1]}`;

type Layout = ScreenLayout & { chips: Box[] };

interface CardNode {
  node: Container;
  cover: Graphics;
  paw: Graphics | null;
}

class SampleSafari implements Game {
  readonly round: SafariRound;
  private readonly backdrop: Backdrop;
  private meadow: Graphics;
  private readonly cards: CardNode[] = [];
  private readonly windows = {} as Record<WindowId, Container>;
  private readonly stamps = {} as Record<Stamp, Container>;
  private claimNode: Container;
  private chips: Container[] = [];
  private readonly glowRing = new Graphics();
  private layoutNow: Layout;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  /** Level 4: Pip's tally still holds the extra path critter (until she finds it). */
  private tallyExtra = true;
  /** What a shown hint lights, until the next right move. */
  private hintGlow: HintTarget | null = null;
  /** Level 6: the fallen branch across two of Pip's cards (a drawing, never a target), until the wind moves it. */
  private branch: Container | null = null;
  /** Level 6: the two covered cards, kept for placing the branch while it lies there and as it slides off. */
  private readonly branchCards: number[];

  constructor(private readonly ctx: GameContext) {
    this.round = new SafariRound(planRound(ctx.level, ctx.rng));
    this.layoutNow = safariLayout(ctx.view, false)!;
    this.backdrop = new Backdrop(
      { sky: [0xd9efff, 0xeef8ff], hills: [0xbfe3a8], horizon: 0.94, clouds: 1, sun: false, seed: 311 },
      ctx.view,
    );
    this.meadow = new Graphics();
    const cardLayer = new Container();
    for (let p = 0; p < CARDS; p++) {
      const node = new Container();
      node.addChild(critterArt(this.round.marks[p], p, 120));
      const cover = coverArt(1, 1);
      node.addChild(cover);
      let paw: Graphics | null = null;
      if (this.round.plan.pip && this.round.seen.has(p)) {
        paw = pawArt(34);
        node.addChild(paw);
        cover.visible = false;
      }
      onTap(node, () => this.tapCard(p));
      cardLayer.addChild(node);
      this.cards.push({ node, cover, paw });
    }
    const buttons = new Container();
    for (const w of WINDOWS) {
      const n = windowArt(w, 1, 1);
      onTap(n, () => this.tapWindow(w));
      this.windows[w] = n;
      buttons.addChild(n);
    }
    for (const s of STAMPS) {
      const n = stampArt(s, 1, 1);
      onTap(n, () => this.tapStamp(s));
      this.stamps[s] = n;
      buttons.addChild(n);
    }
    this.claimNode = new Container();
    this.glowRing.eventMode = 'none';
    this.meadow.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.meadow, cardLayer, buttons, this.claimNode, this.glowRing);
    this.branchCards = [...this.round.plan.covered];
    if (this.branchCards.length) {
      // Over the cards and under the hint glow; the cards under it keep their own tap areas.
      this.branch = new Container();
      this.branch.eventMode = 'none';
      ctx.stage.addChildAt(this.branch, ctx.stage.getChildIndex(buttons));
    }
    this.resize(ctx.view);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  private get level() {
    return this.round.plan.level;
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: this.level,
      phase: r.phase,
      claim: r.phase === 'fix' || r.phase === 'done' ? null : r.claim,
      covered: [...r.covered],
      twice: r.plan.twice,
      answer: r.phase === 'stamp' ? r.answer : null,
      looks: [...r.looks],
      openWindows: r.openWindows,
      chips: [...r.plan.chips],
      trueChips: r.plan.chips.map((_, i) => r.chipTrue(i)),
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      hint: r.hintTarget(),
    };
  }

  start() {
    void this.opening();
  }

  private async opening() {
    const r = this.round;
    this.busy = true;
    this.refresh();
    if (this.level >= 4) {
      await this.sayReport();
      if (this.gone) return;
      await this.instruct();
    } else if (this.level === 3) {
      await this.ctx.say('sample.report', { marks: r.plan.pip === 'sun' ? 'leaves' : 'stars' });
      if (this.gone) return;
      await this.instruct();
    } else {
      await this.instruct();
      if (this.gone) return;
      await this.sayClaim();
    }
    if (this.gone) return;
    this.busy = false;
    this.refresh();
  }

  private instruct() {
    const plan = this.round.plan;
    if (this.level === 1) return this.ctx.instruct('sample.instruct.1', { side: PLACE[plan.windows[0]] });
    if (this.level === 3) return this.ctx.instruct('sample.instruct.3', { side: PLACE[plan.pip!] });
    if (this.level === 4) return this.ctx.instruct('sample.instruct.4');
    if (this.level === 5) return this.ctx.instruct('sample.instruct.5');
    if (this.level === 6) return this.ctx.instruct('sample.instruct.6', { side: PLACE[plan.pip!] });
    return this.ctx.instruct('sample.instruct.2');
  }

  /** Pip's mark at level 4, as one and as many: what Pip counted once more on the path. */
  private get pipMark() {
    const pip = this.round.plan.pip;
    const mark = markOfSide(pip === 'shade' ? 'shade' : 'sun');
    return {
      mark,
      one: mark,
      many: mark === 'leaf' ? 'leaves' : 'stars',
      other: mark === 'leaf' ? 'star' : 'leaf',
    };
  }

  /** Pip's whole report (levels 4–6), spoken at the start and again when the claim card is tapped. */
  private sayReport() {
    if (this.level === 5) return this.ctx.say('sample.report.path');
    if (this.level === 6) {
      const m = this.pipMark;
      return this.ctx.say('sample.report.branch', {
        side: PLACE[this.round.plan.pip!],
        marks: m.many,
        kind: this.kind,
        mark: m.one,
      });
    }
    const m = this.pipMark;
    return this.ctx.say('sample.report.twice', { mark: m.one, marks: m.many });
  }

  /** Level 6: "sunny" or "shady", Pip's side as a word for its critters. */
  private get kind() {
    return this.round.plan.pip === 'shade' ? 'shady' : 'sunny';
  }

  private sayClaim() {
    return this.ctx.say(`sample.claim.${this.round.claim}` as LineId);
  }

  destroy() {
    this.gone = true;
    this.ctx.tw.kill(this.claimNode);
    if (this.branch) this.ctx.tw.kill(this.branch);
  }

  // ---- taps ----

  private press(n: Container) {
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.94);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  private tapCard(p: number) {
    if (this.dead) return;
    if (this.round.phase === 'twice') return this.pickCard(p);
    this.press(this.cards[p].node);
    sfx.pop(5);
    const seen = this.round.seen.has(p);
    void this.ctx.say(
      seen
        ? this.round.marks[p] === 'leaf'
          ? 'sample.card.leaf'
          : 'sample.card.star'
        : 'sample.card.hidden',
    );
  }

  private tapClaim() {
    if (this.dead || this.round.phase === 'fix') return;
    this.press(this.claimNode);
    sfx.bell(9, 0.2);
    // Levels 4–6's claim card holds Pip's whole report, so tapping it repeats the report.
    void (this.level >= 4 ? this.sayReport() : this.sayClaim());
  }

  /** Level 4's second step: the tapped card is the answer to "which critter did Pip count twice?". */
  private pickCard(p: number) {
    if (this.busy) return;
    const r = this.round;
    const out = r.pickCard(p);
    this.press(this.cards[p].node);
    const m = this.pipMark;
    if (out.kind === 'wrongCard') {
      sfx.boing();
      void (out.why === 'offpath'
        ? this.ctx.say('sample.twice.offpath', { mark: m.one })
        : this.ctx.say('sample.twice.othermark', { other: m.other, mark: m.one }));
      this.refresh();
      return;
    }
    if (out.kind !== 'found') return;
    sfx.drum(0.7);
    this.hintGlow = null;
    this.busy = true;
    this.refresh();
    this.liftExtraPaw(p);
    this.tallyExtra = false;
    this.buildClaim();
    const side = PLACE[r.plan.pip ?? 'sun'];
    void this.ctx.say('sample.twice.found', { side }).then(async () => {
      if (this.gone) return;
      this.toFix();
      this.busy = false;
      this.refresh();
      await this.ctx.instruct('sample.fix.ask');
    });
  }

  /** The found card shows two paw prints for a moment, then the extra one lifts away. */
  private liftExtraPaw(p: number) {
    const card = this.cards[p];
    const extra = pawArt(34);
    const base = card.paw?.position ?? { x: -40, y: -40 };
    extra.position.set(base.x + 40, base.y);
    card.node.addChild(extra);
    void this.ctx.tw.wait(0.5).then(() => {
      if (this.gone || extra.destroyed) return;
      void this.ctx.tw
        .to(extra, { alpha: 0, y: extra.y - 50 }, { duration: 0.5, ease: ease.outQuad })
        .then(() => {
          if (!extra.destroyed) extra.destroy();
        });
    });
  }

  private tapWindow(w: WindowId) {
    if (this.dead || this.busy) return;
    const r = this.round;
    if (r.looks.includes(w)) return void this.ctx.say('sample.spent');
    if (r.phase === 'stamp') return void this.ctx.say('sample.stamp.wait');
    const out = r.look(w);
    if (out.kind !== 'looked') return;
    this.press(this.windows[w]);
    this.hintGlow = null;
    this.busy = true;
    void this.lift(w).then(() => {
      if (this.gone) return;
      this.busy = false;
      this.refresh();
      void this.ctx.say('sample.ask.stamp');
    });
    this.refresh();
  }

  /** The leaves over a window's cards lift one after another, with a pentatonic rustle each. */
  private async lift(w: WindowId) {
    const ps = windowPositions(this.round.sunLeft, w).filter((p) => this.cards[p].cover.visible);
    const steps = [5, 7, 8, 10, 12, 14];
    ps.forEach((p, i) => {
      void this.ctx.tw.wait(i * 0.09).then(() => {
        if (this.gone) return;
        sfx.pluck(steps[i % steps.length], 0.18);
        const c = this.cards[p].cover;
        if (c.destroyed || !c.visible) return;
        void this.ctx.tw.to(c, { alpha: 0, y: c.y - 40 }, { duration: 0.32, ease: ease.outQuad });
      });
    });
    // A resize may kill the leaves' tweens, so the round waits on its own clock, then settles every seen cover.
    await this.ctx.tw.wait(ps.length * 0.09 + 0.36);
    if (!this.gone) this.settleCovers();
  }

  /** Every seen card face up: its leaf gone, whatever a resize did to a lift in progress. */
  private settleCovers() {
    const seen = this.round.seen;
    this.cards.forEach((c, p) => {
      if (!seen.has(p) || !c.cover.visible) return;
      this.ctx.tw.kill(c.cover);
      c.cover.visible = false;
    });
  }

  private tapStamp(s: Stamp) {
    if (this.dead || this.busy) return;
    const r = this.round;
    if (r.phase !== 'stamp') return void this.ctx.say('sample.look.first');
    const before = {
      claim: r.claim,
      onlyPip: this.level === 3 && r.looks.length === 1,
      looks: [...r.looks],
      branch: r.branchDown,
    };
    const out = r.stamp(s);
    this.press(this.stamps[s]);
    if (out.kind === 'miss') {
      sfx.boing();
      if (this.level === 4) void this.ctx.say(s === 'yes' ? 'sample.miss.tie' : 'sample.miss.everywhere');
      else if (this.level === 5) {
        // The reason names the look, never the claim's truth: an early Yes is not wrong because Pip is wrong.
        const why = pathMiss(before.looks, s);
        void this.ctx.say(why.line, 'side' in why ? { side: PLACE[why.side] } : undefined);
      } else if (this.level === 6) {
        // Like level 5, the reason names the look: an early No is not right-but-early, it is unsettled.
        const why = r.branchMiss(s);
        if (why.line === 'sample.miss.branch') void this.ctx.say(why.line, { kind: this.kind });
        else if (why.line === 'sample.miss.all') void this.ctx.say(why.line, { side: this.kind });
        else if (why.line === 'sample.miss.seen') void this.ctx.say(...this.seenLine(before.claim));
        else void this.ctx.say(why.line);
      } else void this.ctx.say(...this.reason(before.claim, s, out.answer as Stamp, before.onlyPip));
      this.refresh();
      return;
    }
    if (out.kind !== 'right') return;
    this.hintGlow = null;
    if (out.stamp === 'cant') {
      sfx.bell(7, 0.25);
      void this.ctx.tw.wait(0.16).then(() => this.gone || sfx.bell(10, 0.25));
      if (before.branch && !r.branchDown) return void this.windMovesBranch();
      void this.ctx.say('sample.cant.ok');
      this.refresh();
      return;
    }
    sfx.drum(0.7);
    this.busy = true;
    this.refresh();
    void this.ctx.say(out.stamp === 'yes' ? 'sample.right.yes' : 'sample.right.no').then(async () => {
      if (this.gone) return;
      if (out.next === 'stamp') {
        this.buildClaim();
        this.busy = false;
        this.refresh();
        await this.sayClaim();
        return;
      }
      if (out.next === 'twice') {
        this.busy = false;
        this.refresh();
        await this.ctx.instruct('sample.twice.ask', { marks: this.pipMark.many });
        return;
      }
      if (out.next === 'fix') {
        this.toFix();
        this.busy = false;
        this.refresh();
        await this.ctx.instruct('sample.fix.ask');
        return;
      }
      this.end();
    });
  }

  /** One spoken reason for a wrong stamp, naming where we looked or what we saw. */
  private reason(
    id: ClaimId,
    stamped: Stamp,
    answer: Stamp,
    onlyPip: boolean,
  ): [LineId, Record<string, string>?] {
    const r = this.round;
    if (onlyPip) return ['sample.miss.pip', { side: PLACE[r.plan.pip!] }];
    if (answer === 'cant') return ['sample.miss.only', { side: listOf(r.looks.map((w) => PLACE[w])) }];
    const c = CLAIMS[id];
    if (stamped === 'cant' && this.level === 1)
      return ['sample.miss.all', { side: c.scope === 'sun' ? 'sunny' : 'shady' }];
    return this.seenLine(id);
  }

  private seenLine(id: ClaimId): [LineId, Record<string, string>?] {
    const c = CLAIMS[id];
    const r = this.round;
    const n = r.seenCounts(c.scope);
    if (c.scope === 'meadow' && c.word === 'most' && n.leaf === 6 && n.star === 6) return ['sample.miss.tie'];
    return [
      'sample.miss.seen',
      {
        leaves: counted(n.leaf, 'leaf', 'leaves'),
        stars: counted(n.star, 'star', 'stars'),
        side: SCOPE_PLACE[c.scope],
      },
    ];
  }

  private tapChip(i: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    const out = r.chip(i);
    this.press(this.chips[i]);
    if (out.kind === 'miss') {
      sfx.boing();
      // Level 4's false chips are both "most" claims on six and six: the fix line, then the tie as its reason.
      if (this.level === 4) void this.ctx.say('sample.fix.wrong', { why: VOICE['sample.miss.tie'][0] });
      else void this.ctx.say(...this.seenLine(r.plan.chips[i]));
      this.refresh();
      return;
    }
    if (out.kind !== 'finished') return;
    sfx.drum(0.7);
    this.hintGlow = null;
    this.end();
  }

  private end() {
    if (this.dead) return;
    this.finished = true;
    this.refresh();
    const tally = { misses: this.round.misses, hints: this.round.hints };
    const done: LineId =
      this.level === 4
        ? 'sample.done.twice'
        : this.level === 5
          ? 'sample.done.right'
          : this.level === 6
            ? 'sample.done.window'
            : 'sample.done';
    void this.ctx.say(done).then(() => {
      if (!this.gone) this.ctx.finish(tally);
    });
  }

  /**
   * Level 6, after the right Can't tell yet: the wind rolls the branch off the meadow's outer edge with a soft whoosh,
   * and Pip's window comes back with the windows not yet used.
   */
  private windMovesBranch() {
    this.busy = true;
    this.refresh();
    void this.ctx.say('sample.cant.branch').then(async () => {
      if (this.gone) return;
      const b = this.branch;
      if (b && !b.destroyed) {
        sfx.whoosh();
        const outLeft = this.layoutNow.cards[this.branchCards[0]].x < this.layoutNow.meadow.x;
        const edge = this.layoutNow.meadow.x + ((outLeft ? -1 : 1) * this.layoutNow.meadow.w) / 2;
        await this.ctx.tw.to(
          b,
          { x: edge + (outLeft ? -1 : 1) * 120, rotation: outLeft ? -0.3 : 0.3, alpha: 0 },
          { duration: 0.6, ease: ease.inQuad },
        );
        if (this.gone) return;
      }
      this.dropBranch();
      this.buildClaim();
      await this.ctx.say('sample.branch.gone', { side: PLACE[this.round.plan.pip!] });
      if (this.gone) return;
      this.busy = false;
      this.refresh();
    });
  }

  private dropBranch() {
    if (!this.branch) return;
    this.ctx.tw.kill(this.branch);
    this.branch.destroy({ children: true });
    this.branch = null;
  }

  /** The branch across its two cards, sized to them (about 320 × 60 at full size). */
  private placeBranch() {
    const b = this.branch;
    if (!b || b.destroyed || !this.round.branchDown) return;
    const l = this.layoutNow;
    const [a, c] = this.branchCards.map((p) => l.cards[p]);
    const w = Math.abs(c.x - a.x) + a.w * 0.9,
      h = Math.min(60, a.h * 0.45);
    this.ctx.tw.kill(b);
    b.removeChildren().forEach((c) => c.destroy());
    b.addChild(branchArt(w, h));
    b.position.set((a.x + c.x) / 2, (a.y + c.y) / 2);
    b.rotation = -0.06;
    b.alpha = 1;
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    this.hintGlow = this.round.takeHint();
  }

  // ---- drawing ----

  private buildClaim() {
    const l = this.layoutNow;
    this.claimNode.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.round.phase === 'fix' || this.round.phase === 'done') return;
    const id = this.round.claim;
    const tally = this.level === 4 ? { mark: this.pipMark.mark, extra: this.tallyExtra } : undefined;
    const art = claimArt(id, l.claim.w, l.claim.h, {
      pip: !!this.round.plan.pip,
      // Level 5: where Pip looked, beside Pip's paw (the claim's own picture stays the meadow).
      look: this.level === 5 ? 'path' : undefined,
      branch: this.round.branchDown,
      text: claimWords(id),
      tally,
    });
    this.claimNode.addChild(art);
    this.claimNode.hitArea = new Rectangle(-l.claim.w / 2, -l.claim.h / 2, l.claim.w, l.claim.h);
    this.claimNode.position.set(l.claim.x, l.claim.y);
    if (!this.claimNode.listenerCount('pointerdown')) onTap(this.claimNode, () => this.tapClaim());
  }

  private toFix() {
    this.layoutNow = safariLayout(this.ctx.view, true) ?? this.layoutNow;
    this.buildChips();
    this.resize(this.ctx.view);
  }

  private buildChips() {
    const l = this.layoutNow;
    this.chips.forEach((c) => c.destroy({ children: true }));
    this.chips = this.round.plan.chips.map((id, i) => {
      const b = l.chips[i];
      const n = new Container();
      n.addChild(claimArt(id, b.w, b.h, { text: claimWords(id) }));
      n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      n.position.set(b.x, b.y);
      onTap(n, () => this.tapChip(i));
      this.ctx.stage.addChildAt(n, this.ctx.stage.getChildIndex(this.glowRing));
      return n;
    });
  }

  /** Which windows and stamps show, from the round's phase. */
  private refresh() {
    const r = this.round;
    const l = this.layoutNow;
    const fix = r.phase === 'fix' || r.phase === 'done';
    for (const w of WINDOWS) {
      const n = this.windows[w];
      const offered = r.plan.windows.includes(w);
      const spent = r.looks.includes(w);
      const open = r.openWindows.includes(w);
      // Upright: spent windows stay, dimmed; unused ones hide while a stamp is due. Sideways: the column holds the
      // windows only while a look is due.
      n.visible = offered && !fix && (l.upright ? spent || open : r.phase === 'look');
      n.alpha = spent ? 0.4 : 1;
      n.eventMode = n.visible ? 'static' : 'none';
    }
    for (const s of STAMPS) {
      const n = this.stamps[s];
      n.visible = r.phase === 'stamp';
      n.eventMode = n.visible ? 'static' : 'none';
    }
    this.claimNode.visible = !fix;
  }

  resize(view: View) {
    const fix = this.round.phase === 'fix' || this.round.phase === 'done';
    const l = (this.layoutNow = safariLayout(view, fix) ?? this.layoutNow);
    this.backdrop.resize(view);
    const old = this.meadow;
    this.meadow = meadowArt(l.meadow, l.cards, this.round.sunLeft);
    this.meadow.eventMode = 'none';
    this.ctx.stage.addChildAt(this.meadow, this.ctx.stage.getChildIndex(old));
    old.destroy();
    this.cards.forEach((c, p) => {
      const b = l.cards[p];
      c.node.position.set(b.x, b.y);
      c.node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      const k = Math.min(b.w / 150, b.h / 140);
      (c.node.children[0] as Graphics).scale.set(k);
      (c.node.children[0] as Graphics).y = 4 * k;
      this.ctx.tw.kill(c.cover);
      // A seen card's leaf is gone, even if a resize cut its lift short.
      if (this.round.seen.has(p) && !this.busy) c.cover.visible = false;
      if (c.cover.visible) {
        const fresh = coverArt(b.w - 8, b.h - 8);
        c.node.addChildAt(fresh, c.node.getChildIndex(c.cover));
        c.cover.destroy();
        c.cover = fresh;
      }
      if (c.paw) c.paw.position.set(-b.w / 2 + 24, -b.h / 2 + 22);
    });
    for (const w of WINDOWS)
      this.placeButton(this.windows[w], l.windows[w], () => windowArt(w, l.windows[w].w, l.windows[w].h));
    for (const s of STAMPS)
      this.placeButton(this.stamps[s], l.stamps[s], () => stampArt(s, l.stamps[s].w, l.stamps[s].h));
    this.placeBranch();
    this.buildClaim();
    if (fix) {
      this.chips.forEach((n, i) => {
        const b = l.chips[i];
        n.position.set(b.x, b.y);
      });
      if (
        this.chips.length &&
        this.chips[0].hitArea instanceof Rectangle &&
        this.chips[0].hitArea.width !== l.chips[0].w
      )
        this.buildChips();
    }
    this.refresh();
  }

  private placeButton(n: Container, b: Box, draw: () => Container) {
    n.removeChildren().forEach((c) => c.destroy({ children: true }));
    n.addChild(draw());
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const t = this.glowTarget();
    if (!t) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(t.x - t.w / 2 - pulse, t.y - t.h / 2 - pulse, t.w + 2 * pulse, t.h + 2 * pulse, 26)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  /** A hint, or two misses on a claim, lights the next helpful touch. */
  private glowTarget(): Box | null {
    const r = this.round;
    const t = this.hintGlow ?? (r.glowing && r.phase !== 'look' ? r.hintTarget() : null);
    if (!t) return null;
    const l = this.layoutNow;
    if ('window' in t) return r.openWindows.includes(t.window) ? l.windows[t.window] : null;
    if ('stamp' in t) return r.phase === 'stamp' ? l.stamps[t.stamp] : null;
    if ('card' in t) return r.phase === 'twice' ? l.cards[t.card] : null;
    return r.phase === 'fix' ? l.chips[t.chip] : null;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful looker: the deciding window, then the right stamp (level 4: then Pip's doubled card); a true note. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const t = this.round.hintTarget();
    if (!t) return null;
    if ('window' in t) return { tap: { on: this.windows[t.window] }, pause: 1.6 };
    if ('stamp' in t) return { tap: { on: this.stamps[t.stamp] }, pause: 1.4 };
    if ('card' in t) return { tap: { on: this.cards[t.card].node }, pause: 1.4 };
    return { tap: { on: this.chips[t.chip] }, pause: 1.4 };
  }
}

/** Positions a scope covers (re-exported for the scripted play). */
export { scopePositions };

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new SampleSafari(ctx);
