import { ink } from '../../art/palette';
import { ease } from '../../engine/tween';
import type { CouchControls } from '../../engine/controller';
import type { GameContext, TouchIntent } from '../types';
import { BouncyLaunch } from './base';
import { betweenTriples, padAt, PADS, planFor, pullFor, type BetweenTriple } from './logic';

/** Level 9, Between two flights: two watched pulls plant flags, then she predicts where a pull between them lands. */
export class BetweenLaunch extends BouncyLaunch {
  /** Between two flights: each round's short, middle and long pull, as clouds. */
  readonly betweens: BetweenTriple[];
  /** Between two flights: 0 while the short pull flies, 1 the long one, 2 once the middle pull waits for her pick. */
  betweenStep = 0;
  private readonly betweenFlights: number[] = [];

  constructor(ctx: GameContext) {
    const plan = planFor(ctx.level);
    const betweens = betweenTriples(ctx.rng, plan.shots);
    super(
      ctx,
      betweens.map((t) => t.mid),
    );
    this.betweens = betweens;
  }

  protected override get tapsPadsToPredict() {
    return true;
  }

  protected override get showsPreviewOnResize() {
    return true;
  }

  protected override get recordObservedPulls() {
    return false;
  }

  protected override get awaitsPraiseBeforeAsk() {
    return true;
  }

  protected override canPredict() {
    return this.betweenStep >= 2;
  }

  override autotouch(): TouchIntent | null {
    if (this.flying || this.finished || this.unasked || this.betweenStep < 2) return null;
    const target = this.targets[this.shot];
    return target === undefined ? null : { tap: { on: this.pads[target] } };
  }

  override control(_input: CouchControls, _dt: number) {}

  protected override predictionBase(): number | undefined {
    const between = this.betweens[this.shot];
    return between && padAt([between.low, between.high, between.mid][this.betweenStep]);
  }

  protected override askModeShot() {
    return this.betweenRound();
  }

  protected override onLanded(f: number) {
    if (this.betweenStep < 2) return this.betweenWatched();
    return super.onLanded(f);
  }

  protected override praiseLine(predicted: boolean | undefined) {
    this.betweenFlights.push(this.targets[this.shot]);
    this.drawFlag();
    return this.ctx.say(predicted ? 'launch.predicted' : 'launch.between-why', {
      n: this.targets[this.shot] + 1,
    });
  }

  protected override drawHistory() {
    super.drawHistory();
    // Between two flights: the two watched pulls stay as faint rings at the spring, so the middle pull is seen to sit between them.
    const between = this.betweens[this.shot];
    if (between && this.betweenStep >= 1) {
      for (const pad of this.betweenStep === 1 ? [between.low] : [between.low, between.high]) {
        this.compareRing
          .circle(this.seat.x, this.seat.y, pullFor(padAt(pad)))
          .stroke({ width: 4, color: ink, alpha: 0.3 });
      }
    }
  }

  protected override flagEntries(): number[] {
    return this.betweenFlights.map(padAt);
  }

  protected override flagNumber(f: number): string {
    return String(Math.round(f * PADS + 0.5));
  }

  /** Between two flights: a short and a long shown pull fly and leave flags, then the pull between them waits for a pick. */
  private async betweenRound() {
    this.betweenStep = 0;
    this.betweenFlights.length = 0;
    this.drawFlag();
    this.drawHistory();
    this.showPredictionPull();
    await this.instruct('launch.between-watch');
    if (!this.finished && !this.flying) void this.launch(padAt(this.betweens[this.shot].low));
  }

  /** One of the two watched pulls has landed: plant its flag, then show the next pull. Watched flights are never judged. */
  private async betweenWatched() {
    const t = this.betweens[this.shot];
    const pad = this.betweenStep === 0 ? t.low : t.high;
    this.betweenFlights.push(pad);
    this.drawFlag();
    await this.ctx.say('launch.revealed', { n: pad + 1 });
    await this.ctx.tw.to(this.pet, { x: this.seat.x, y: this.seat.y }, { duration: 0.7, ease: ease.outBack });
    this.betweenStep++;
    this.flying = false;
    this.showPredictionPull();
    this.drawHistory();
    await this.ctx.tw.wait(0.5);
    if (this.finished || this.flying) return;
    if (this.betweenStep === 1) return void this.launch(padAt(t.high));
    await this.instruct('launch.between');
  }
}
