import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import { RoundButton } from '../../ui/buttons';
import { HINT_AFTER } from '../../progress/coach';
import type { TouchIntent } from '../types';
import { Duck, sameIcon } from './art';
import { DuckPond } from './base';
import {
  compareAnswer,
  compareMove,
  comparePairs,
  compareRounds,
  compareSide,
  compareStart,
  COMPARE_POND_RY,
  COMPARE_SCALE,
  PAD_R,
  padSpot,
  pondDrawRx,
  POND_RX,
  SPLIT_BRIDGE_HALF,
  type CompareAnswer,
  type CompareRound,
} from './logic';

/** Level 18, which side has more? Each side's ducks pop up on the split pond, then they pair up across the bridge. */
export class DuckCompare extends DuckPond {
  /** Level 18: the rounds still to come, and this round: the ducks on each side, whether they have paired up, and the targets. */
  private compares: CompareRound[] = [];
  private cmp: {
    round: CompareRound;
    left: Duck[];
    right: Duck[];
    paired: boolean;
    sides: { area: Container; flash: Graphics; side: 'left' | 'right' }[];
    same: RoundButton;
  } | null = null;

  /** A round of level 18: each side's ducks pop up on the split pond (lined up, or scattered), then "Which side has more?" */
  private async startCompare() {
    const rng = this.ctx.rng;
    if (!this.compares.length) this.compares = compareRounds(rng, this.plan);
    const round = this.compares.shift()!;
    if (this.sizePond({ pondRx: POND_RX, pondRy: COMPARE_POND_RY })) this.resize(this.view);
    const { x, y } = this.pondCenter();
    const popIn = (n: number, sign: -1 | 1, wait: number) =>
      compareStart(rng, n, sign, round.scatter).map((slot, i) => {
        const d = new Duck();
        d.eventMode = 'none';
        d.pondOffset = slot;
        d.position.set(x + slot[0], y + slot[1]);
        d.setSwimming(true);
        d.zIndex = d.y;
        d.scale.set(0);
        this.ducks.addChild(d);
        this.swimmers.push(d);
        void this.tw.to(
          d.scale,
          { x: COMPARE_SCALE, y: COMPARE_SCALE },
          { duration: 0.3, delay: wait + i * 0.05, ease: ease.outBack },
        );
        return d;
      });
    const left = popIn(round.left, -1, 0);
    sfx.splash();
    await this.tw.wait(0.5);
    const right = popIn(round.right, 1, 0);
    sfx.splash();
    await this.tw.wait(0.6);
    if (this.finished) return;
    const sides = (['left', 'right'] as const).map((side) => {
      const area = new Container();
      const flash = new Graphics();
      flash.alpha = 0;
      area.addChild(flash);
      onTap(area, () => void this.pickCompare(side), { cooldown: 400 });
      this.ctx.stage.addChild(area);
      return { area, flash, side };
    });
    const same = new RoundButton(sameIcon(), swatch.blue, PAD_R, () => void this.pickCompare('same'));
    same.scale.set(0);
    this.ctx.stage.addChild(same);
    void this.tw.to(same.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    this.cmp = { round, left, right, paired: false, sides, same };
    this.layoutCompare();
    // The first round is the model: the ducks pair up before the question, so she sees what "more" looks like.
    if (this.round === 0) await this.pairUp();
    if (this.finished || !this.cmp) return;
    await this.ctx.instruct('duckcmp.ask');
    this.busy = false;
  }

  /** The two sides' tap areas (each half of the pond, either side of the bridge) and "the same" in the pad row. */
  private layoutCompare() {
    const cmp = this.cmp;
    if (!cmp) return;
    const v = this.view;
    const { x, y } = this.pondCenter();
    const rx = pondDrawRx(v, this.pondRx);
    const ry = this.pondRy;
    const w = rx - SPLIT_BRIDGE_HALF;
    for (const { area, flash, side } of cmp.sides) {
      const sign = side === 'left' ? -1 : 1;
      area.position.set(x + sign * (SPLIT_BRIDGE_HALF + w / 2), y);
      area.hitArea = new Rectangle(-w / 2, -ry, w, 2 * ry);
      flash
        .clear()
        .ellipse(0, 0, w / 2 - 10, ry - 10)
        .fill({ color: 0xffffff, alpha: 0.35 });
    }
    const at = padSpot(v, 0, 1);
    cmp.same.position.set(at.x, at.y);
  }

  /** The right side or "the same", pulsing after two misses on this round. */
  protected override drawHintRing() {
    super.drawHintRing();
    if (this.wrongThisRound < HINT_AFTER) return;
    const g = this.cmpRing;
    const cmp = this.cmp;
    if (!cmp) return;
    const pulse = 5 * Math.sin(this.clock * 8);
    const answer = compareAnswer(cmp.round);
    if (answer === 'same') {
      g.circle(cmp.same.x, cmp.same.y, PAD_R + 18 + pulse).stroke({ width: 10, color: 0xfff3a0, alpha: 0.9 });
      return;
    }
    const area = cmp.sides.find((s) => s.side === answer)!.area;
    const hit = area.hitArea as Rectangle;
    g.roundRect(
      area.x + hit.x - 6 - pulse,
      area.y + hit.y - 6 - pulse,
      hit.width + 12 + 2 * pulse,
      hit.height + 12 + 2 * pulse,
      40,
    ).stroke({
      width: 10,
      color: 0xfff3a0,
      alpha: 0.9,
    });
  }

  /**
   * The ducks pair up across the bridge: each side lines up outward from it (mirror images), each pair bobs together and gets a
   * ring, then the spare ducks on the side with more hop and quack.
   */
  private async pairUp() {
    const cmp = this.cmp;
    if (!cmp) return;
    if (!cmp.paired) {
      cmp.paired = true;
      await this.ctx.say('duckcmp.pairs');
      if (!this.cmp) return;
      const { x, y } = this.pondCenter();
      const lineUp = (ducks: Duck[], sign: -1 | 1) =>
        compareSide(ducks.length, sign).map((slot, i) => {
          const d = ducks[i];
          d.pondOffset = slot;
          return this.tw
            .to(d, { x: x + slot[0], y: y + slot[1] }, { duration: 0.5, ease: ease.inOutSine })
            .then(() => {
              if (!d.destroyed) d.zIndex = d.y;
            });
        });
      await Promise.all([...lineUp(cmp.left, -1), ...lineUp(cmp.right, 1)]);
      const { pairs } = comparePairs(cmp.left.length, cmp.right.length);
      for (let i = 0; i < pairs; i++) {
        if (!this.cmp) return;
        for (const d of [cmp.left[i], cmp.right[i]]) {
          d.bob();
          d.markCounted(true);
        }
        sfx.bell(5 + (i % 5), 0.15);
        await this.tw.wait(0.28);
      }
    }
    await this.showSpare();
  }

  /** The ducks with no partner hop and glow; with none spare, every pair bobs once more. */
  private async showSpare() {
    const cmp = this.cmp;
    if (!cmp) return;
    const { spare } = comparePairs(cmp.left.length, cmp.right.length);
    if (!spare) {
      for (const d of [...cmp.left, ...cmp.right]) d.bob();
      return;
    }
    const ducks = spare.seats.map((i) => (spare.side === 'left' ? cmp.left : cmp.right)[i]);
    ducks.forEach((d, i) => {
      d.glow(true);
      void this.tw.wait(i * 0.12).then(() => {
        if (d.destroyed) return;
        d.critter.hop(0.5);
        if (i < 3) sfx.animal('quack');
      });
    });
    await this.tw.wait(0.4 + ducks.length * 0.12);
  }

  /** She taps a side or "the same". A right answer pairs the ducks up (if they have not yet) and says why; a wrong one shows the pairs. */
  private async pickCompare(pick: CompareAnswer) {
    const cmp = this.cmp;
    if (!cmp || this.busy || this.finished) return;
    this.busy = true;
    const answer = compareAnswer(cmp.round);
    const side = cmp.sides.find((s) => s.side === pick);
    if (side) {
      side.flash.alpha = 1;
      void this.tw.to(side.flash, { alpha: 0 }, { duration: 0.5 });
    }
    if (pick === answer) {
      sfx.bell(9, 0.3);
      await this.pairUp();
      if (!this.cmp) return;
      await this.ctx.say(answer === 'same' ? 'duckcmp.same' : 'duckcmp.more');
      this.clearCompare();
      await this.roundWon(0, false);
      return;
    }
    this.misses++;
    this.wrongThisRound++;
    sfx.boing();
    await this.pairUp();
    if (!this.cmp) return;
    await this.ctx.say(answer === 'same' ? 'duckcmp.hintSame' : 'duckcmp.hintMore');
    // From the second miss the right side (or "the same") glows, and this round counts one hint.
    if (this.wrongThisRound === HINT_AFTER) this.hints++;
    this.busy = false;
  }

  /** The ghost finger at level 18: the middle of the side with more, or "the same". */
  private compareIntent(): TouchIntent | null {
    const cmp = this.cmp;
    if (!cmp) return null;
    const move = compareMove(cmp.round);
    if (move === 'same') return { tap: { on: cmp.same } };
    return { tap: { on: cmp.sides.find((s) => s.side === move)!.area } };
  }

  /** The targets go and the rings come off before the ducks swim away. */
  private clearCompare() {
    const cmp = this.cmp;
    if (!cmp) return;
    this.cmp = null;
    this.cmpRing.clear();
    for (const d of [...cmp.left, ...cmp.right]) {
      d.markCounted(false);
      d.glow(false);
    }
    for (const { area } of cmp.sides) area.destroy({ children: true });
    cmp.same.destroy({ children: true });
  }

  protected override modeRound() {
    return this.startCompare();
  }

  protected override modeIntent() {
    return this.compareIntent();
  }

  protected override layoutMode() {
    this.layoutCompare();
  }
}
