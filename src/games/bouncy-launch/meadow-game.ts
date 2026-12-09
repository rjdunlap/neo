import { Container, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { CouchControls } from '../../engine/controller';
import type { GameContext, TouchIntent } from '../types';
import { flowerArt } from './art';
import { BouncyLaunch } from './base';
import { meadowLandings, planFor } from './logic';

/** Level 13, Flower meadow: touch anywhere to bounce the pet and leave a flower where it lands. */
export class MeadowLaunch extends BouncyLaunch {
  /** Level 13, the flower meadow: where each landing comes down, and the flowers left so far (as strip fractions). */
  readonly landings: number[];
  readonly flowers: { f: number; art: Container }[] = [];
  /** Level 13: the whole screen behind the pet bounces it. */
  readonly meadowInput = new Container();
  private readonly meadow = new Container();

  constructor(ctx: GameContext) {
    const plan = planFor(ctx.level);
    const landings = meadowLandings(ctx.rng, plan.shots);
    super(ctx, []);
    this.landings = landings;
    this.meadow.eventMode = 'none';
    ctx.stage.addChildAt(this.meadow, ctx.stage.getChildIndex(this.backdrop) + 1);
    // A touch anywhere, the pet included, bounces it; the round button keeps the instruction above the screen layer.
    ctx.stage.addChildAt(this.meadowInput, ctx.stage.getChildIndex(this.replay));
    onTap(this.pet, (e) => this.bounce(this.ctx.stage.toLocal(e.global)), { cooldown: 300 });
    onTap(this.meadowInput, (e) => this.bounce(this.ctx.stage.toLocal(e.global)), { cooldown: 300 });
  }

  protected override get handlesOwnInput() {
    return true;
  }

  protected override get hasPads() {
    return false;
  }

  protected override get recordObservedPulls() {
    return false;
  }

  protected override get hidesHistoryArc() {
    return true;
  }

  protected override get playsLandingMarimba() {
    return false;
  }

  // The flower meadow: a touch out in the sky, away from the pet, shows that anywhere bounces it.
  override autotouch(): TouchIntent | null {
    if (this.flying || this.finished || this.unasked) return null;
    return { tap: { on: this.meadowInput, x: this.view.w * 0.62, y: this.view.h * 0.38 } };
  }

  // The flower meadow has no spring to squash: a press is a touch.
  override control(input: CouchControls) {
    if (this.flying || this.finished) return;
    if (input.players.some((p) => p.action)) this.bounce();
  }

  override resize(v: View) {
    super.resize(v);
    this.meadowInput.hitArea = new Rectangle(0, 0, v.w, v.h);
    for (const { f, art } of this.flowers) art.position.set(this.landX(f), this.strip.y + 6);
  }

  protected override async askModeShot() {
    if (this.shot === 0) await this.instruct('launch.anywhere');
  }

  protected override recordRightLanding(f: number) {
    super.recordRightLanding(f);
    this.plantFlower(f);
  }

  /**
   * Level 13: a touch anywhere (or a press) bounces the pet to the next landing. A touch while it is in the air or hopping
   * back rings free, with a few sparkles where she touched, and counts nothing.
   */
  bounce(at?: { x: number; y: number }) {
    if (this.finished) return;
    if (this.flying || this.shot >= this.landings.length) {
      if (!at) return;
      sfx.pop(this.ctx.rng.int(3, 9));
      this.ctx.particles.burst(at.x, at.y, {
        kind: 'star',
        colors: [0xffffff, swatch.yellow.light],
        count: 6,
        speed: [60, 160],
        gravity: 0,
        life: [0.3, 0.6],
      });
      return;
    }
    void this.launch(this.landings[this.shot]);
  }

  /** Where the pet came down, a flower pops up and stays: the meadow fills because she touched. */
  private plantFlower(f: number) {
    const colors = ['pink', 'yellow', 'purple', 'red', 'blue'] as const;
    const color = swatch[colors[this.flowers.length % colors.length]];
    const art = flowerArt(color);
    art.eventMode = 'none';
    art.position.set(this.landX(f), this.strip.y + 6);
    art.scale.set(0.01);
    this.meadow.addChild(art);
    this.flowers.push({ f, art });
    sfx.marimba(this.flowers.length + 2);
    void this.ctx.tw.to(art.scale, { x: 1, y: 1 }, { duration: 0.45, ease: ease.outBack });
  }
}
