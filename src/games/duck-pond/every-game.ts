import { Circle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import { RoundButton } from '../../ui/buttons';
import { checkIcon } from '../../ui/icons';
import type { GameContext, TouchIntent } from '../types';
import type { Duck } from './art';
import { DuckPond, plural } from './base';
import {
  CHECK_R,
  everyMove,
  everySeats,
  everyTotals,
  firstFreeSeat,
  keepVerdict,
  nextHintMove,
  POND_RX,
  roundDone,
} from './logic';

/** Level 16, every way: ducks cross the bridge to split the total, and each new split kept on the pond makes a card. */
export class DuckEvery extends DuckPond {
  /** Level 16: this round's total, the right counts kept so far, who sits where, and how the round is going. */
  private every: {
    total: number;
    found: Set<number>;
    seats: ReturnType<typeof everySeats>;
    left: (Duck | null)[];
    right: (Duck | null)[];
    /** Keeps of splits already found, in a row; the second glows a duck. */
    again: number;
    hinted: boolean;
    saidFirst: boolean;
  } | null = null;

  /** The ducks, all on one side to start (the left in the first round, either in the rest), then the sign, the empty row and the pet's line. */
  private async startEvery() {
    const total = everyTotals(this.plan)[this.round];
    const startRight = this.round > 0 && this.ctx.rng.chance(0.5);
    const seats = everySeats(total);
    const side = startRight ? seats.right : seats.left;
    const e = {
      total,
      found: new Set<number>(),
      seats,
      left: Array.from({ length: total }, (): Duck | null => null),
      right: Array.from({ length: total }, (): Duck | null => null),
      again: 0,
      hinted: false,
      saidFirst: false,
    };
    this.every = e;
    this.cardRow.reset(total - 1);
    this.check!.visible = false;
    await this.arrive(total, side, { scale: seats.scale, pondRx: POND_RX }, startRight);
    this.swimmers.forEach((d, i) => {
      (startRight ? e.right : e.left)[i] = d;
      d.hitArea = new Circle(0, -46, seats.hitR);
      onTap(d, () => void this.crossBridge(d), { cooldown: 300 });
    });
    this.showWays();
    this.check!.visible = true;
    this.check!.scale.set(0);
    void this.tw.to(this.check!.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.outBack });
    this.refreshCheck();
    await this.ctx.instruct('duck.every', { n: total });
    if (this.round === 0) await this.ctx.say('duck.everyFind', { what: 'ducks' });
    this.busy = false;
  }

  private everyCounts() {
    const e = this.every!;
    const right = e.right.filter(Boolean).length;
    return { left: e.total - right, right };
  }

  /** The sign reads the live split as numerals, "3 and 2". */
  private showWays() {
    const { left, right } = this.everyCounts();
    this.sign.visible = true;
    this.sign.scale.set(1);
    this.signText.style.fontSize = 40;
    this.signText.y = 0;
    this.signText.text = `${left} and ${right}`;
    this.signDots.clear();
  }

  /** The check is lit while both sides hold a duck. */
  private refreshCheck() {
    const { left, right } = this.everyCounts();
    if (this.check) this.check.alpha = left > 0 && right > 0 ? 1 : 0.45;
  }

  private clearEveryGlow() {
    for (const d of this.swimmers) d.glow(false);
  }

  /** A tapped duck hops across the bridge to the nearest free seat on the other side. Every tap is allowed: it is how she tries splits. */
  private async crossBridge(d: Duck) {
    const e = this.every;
    if (!e || this.busy || this.finished || d.hopping) return;
    const from = e.left.includes(d) ? e.left : e.right.includes(d) ? e.right : null;
    if (!from) return;
    const toRight = from === e.left;
    const to = toRight ? e.right : e.left;
    from[from.indexOf(d)] = null;
    const seat = firstFreeSeat(to.flatMap((x, i) => (x ? [i] : [])));
    to[seat] = d;
    const spot = (toRight ? e.seats.right : e.seats.left)[seat];
    d.pondOffset = spot;
    d.glow(false);
    this.showWays();
    this.refreshCheck();
    sfx.animal('quack');
    const c = this.pondCenter();
    await d.hopTo(c.x + spot[0], c.y + spot[1], 0.5, 90);
    if (d.destroyed) return;
    // A resize during the hop moved the pond: land where the seat is now.
    const now = this.pondCenter();
    d.position.set(now.x + spot[0], now.y + spot[1]);
    d.zIndex = d.y;
    sfx.splash();
  }

  /** The check: keep this split. A new one makes a card; one already found pulses its card; an empty side is not a split yet. */
  private async keepSplit() {
    const e = this.every;
    if (!e || this.busy || this.finished || !this.check?.visible) return;
    this.busy = true;
    while (this.swimmers.some((d) => d.hopping)) await this.tw.wait(0.1);
    const { left, right } = this.everyCounts();
    const verdict = keepVerdict(e.total, right, e.found);
    if (verdict === 'none') {
      if (!e.saidFirst) {
        e.saidFirst = true;
        await this.ctx.say('duck.wayFirst', { n: plural(e.total) });
      }
      this.busy = false;
      return;
    }
    if (verdict === 'again') {
      this.cardRow.pulse([right]);
      sfx.pop();
      e.again++;
      // The second repeat in a row glows the duck to move next; that is the round's one hint.
      if (e.again >= 2) {
        const move = nextHintMove(e.total, right, e.found);
        const side = move === 'left' ? e.left : e.right;
        const duck = [...side].reverse().find((d) => d && !d.hopping);
        if (duck) {
          this.clearEveryGlow();
          duck.glow(true);
          if (!e.hinted) {
            e.hinted = true;
            this.hints++;
          }
        }
      }
      await this.ctx.say('duck.wayAgain', { a: left, b: right });
      if (e.again >= 2) await this.ctx.say('duck.wayHint', { n: plural(e.total) });
      this.busy = false;
      return;
    }
    e.again = 0;
    this.clearEveryGlow();
    e.found.add(right);
    sfx.sparkle();
    sfx.bell(4 + (e.found.size % 6), 0.2);
    this.cardRow.add(left, right);
    for (const d of this.swimmers) d.critter.hop(0.4);
    await this.ctx.say('duck.way', { a: left, b: right });
    if (verdict === 'swap') {
      this.cardRow.pulse([right, e.total - right]);
      await this.ctx.say('duck.waySwap', { a: left, b: right });
    }
    if (roundDone(e.total, e.found)) {
      await this.ctx.say('duck.wayAll', { n: e.total, ways: e.total - 1 });
      this.every = null;
      this.check.visible = false;
      await this.roundWon(e.total, false);
      return;
    }
    this.busy = false;
  }

  /** The ghost finger: keep the split on the pond when it is a new one, else tap a duck on the side the hint names. */
  private everyIntent(): TouchIntent | null {
    const e = this.every;
    if (!e || !this.check?.visible) return null;
    const move = everyMove(e.total, this.everyCounts().right, e.found);
    if (move === null) return null;
    if (move === 'check') return { tap: { on: this.check } };
    const side = move === 'left' ? e.left : e.right;
    const duck = side.find((d) => d && !d.hopping);
    return duck ? { tap: { on: duck, y: -46 } } : null;
  }

  constructor(ctx: GameContext) {
    super(ctx);
    // The check keeps the split on the pond (lit only while both sides hold a duck).
    this.check = new RoundButton(checkIcon(), swatch.green, CHECK_R, () => void this.keepSplit());
    this.check.visible = false;
    ctx.stage.addChild(this.check);
  }

  protected override modeRound() {
    return this.startEvery();
  }

  protected override modeIntent() {
    return this.everyIntent();
  }
}
