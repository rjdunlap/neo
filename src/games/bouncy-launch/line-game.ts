import { Container, Graphics, Rectangle } from 'pixi.js';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { idle, type CouchControls } from '../../engine/controller';
import type { GameContext, TouchIntent } from '../types';
import { drawNumberLine } from './art';
import { BouncyLaunch } from './base';
import { nearestTick, tickAt, TICKS } from './logic';

/** Level 10, Where on the line?: tap a 1–10 number line to predict where a shown pull lands, then see how close. */
export class LineLaunch extends BouncyLaunch {
  /** Level 10: the whole stretch over the number line takes the tap, routed to the nearest tick. */
  readonly lineInput = new Container();
  private readonly lineArt = new Graphics();
  private readonly lineNumbers = new Container();
  /** Level 10: where each shown pull landed (ticks), and the last shot's pick and landing, marked until the next pick. */
  private readonly lineFlights: number[] = [];
  private lineGap: { said: number; landed: number } | undefined;

  constructor(ctx: GameContext) {
    super(ctx);
    this.lineArt.eventMode = this.lineNumbers.eventMode = 'none';
    const arcIdx = ctx.stage.getChildIndex(this.lastArc);
    ctx.stage.addChildAt(this.lineArt, arcIdx);
    ctx.stage.addChildAt(this.lineNumbers, arcIdx + 1);
    // Below the round button, so a tap at the spring still repeats the instruction.
    ctx.stage.addChildAt(this.lineInput, ctx.stage.getChildIndex(this.replay));
    onTap(this.lineInput, (e) => void this.pickTick(this.ctx.stage.toLocal(e.global).x), { cooldown: 500 });
    onTap(this.pet, () => this.repeatInstruction(), { cooldown: 500 });
  }

  protected override get handlesOwnInput() {
    return true;
  }

  protected override get showsPreviewOnResize() {
    return true;
  }

  protected override get recordObservedPulls() {
    return false;
  }

  // Shown-pull levels wait on the ghost finger's tap, not a key.
  override autoplay(): CouchControls {
    return idle();
  }

  override control(_input: CouchControls, _dt: number) {}

  override autotouch(): TouchIntent | null {
    if (this.flying || this.finished || this.unasked) return null;
    const target = this.targets[this.shot];
    if (target === undefined || this.prediction !== undefined) return null;
    return { tap: { on: this.lineInput, x: this.landX(tickAt(target)), y: this.strip.y + 40 } };
  }

  override resize(v: View) {
    super.resize(v);
    // From well above the landings down to the bottom edge, and a little past each end of the line.
    const top = this.strip.y - 230;
    this.lineInput.hitArea = new Rectangle(
      this.strip.x0 - 30,
      top,
      this.strip.x1 - this.strip.x0 + 60,
      v.h - top,
    );
    this.drawLine();
  }

  protected override async askModeShot(said?: Promise<unknown>): Promise<void> {
    this.showPredictionPull();
    await this.instruct('launch.line', undefined, said);
  }

  protected override praiseLine() {
    const landed = this.targets[this.shot];
    const pick = this.prediction ?? landed;
    this.lineFlights.push(landed);
    this.lineGap = { said: pick, landed };
    this.prediction = undefined;
    this.drawLine();
    const gap = Math.abs(pick - landed);
    return this.ctx.say(gap === 0 ? 'launch.line-yes' : gap === 1 ? 'launch.line-near' : 'launch.line-gap', {
      said: pick + 1,
      n: landed + 1,
      gap,
    });
  }

  protected override flagEntries(): number[] {
    return [...new Set(this.lineFlights)].map(tickAt);
  }

  protected override flagNumber(f: number): string {
    return String(Math.round(f * TICKS + 0.5));
  }

  /** Level 10: a tap over the number line picks its nearest tick; then the shown pull flies. Never a miss. */
  async pickTick(x: number) {
    if (this.flying || this.finished || this.prediction !== undefined) return;
    const target = this.targets[this.shot];
    if (target === undefined) return;
    this.dropAsk();
    this.prediction = nearestTick((x - this.strip.x0) / (this.strip.x1 - this.strip.x0));
    this.lineGap = undefined;
    this.drawLine();
    sfx.pop(5);
    await this.ctx.say('launch.lets-see');
    if (!this.finished) void this.launch(tickAt(target));
  }

  /** Level 10's number line: ten ticks numbered 1 to 10, her pick ringed, and after a flight the gap from pick to landing. */
  private drawLine() {
    const g = this.lineArt.clear();
    this.lineNumbers.removeChildren().forEach((c) => c.destroy());
    drawNumberLine(
      g,
      this.lineNumbers,
      (i) => this.landX(tickAt(i)),
      this.landX(0),
      this.landX(1),
      this.strip.y + 26,
      this.prediction ?? this.lineGap?.said,
      this.lineGap,
    );
  }
}
